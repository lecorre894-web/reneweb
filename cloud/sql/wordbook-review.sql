-- Apply only as the dedicated WordBook database owner.
-- Public ingestion must never have access to the private review ledger.
CREATE TABLE IF NOT EXISTS wordbook_store.reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 contribution_id uuid NOT NULL REFERENCES wordbook_store.contributions(id),
 reviewed_at timestamptz NOT NULL DEFAULT now(),
 reviewer_family text NOT NULL CHECK (char_length(reviewer_family) BETWEEN 1 AND 60),
 reviewer_kind text NOT NULL CHECK (reviewer_kind IN ('model','source_audit')),
 verdict text NOT NULL CHECK (verdict IN ('SUPPORTED','CONTRADICTED','INSUFFICIENT')),
 controls_passed boolean NOT NULL,
 evidence_sha256 text NOT NULL CHECK (evidence_sha256 ~ '^[0-9a-f]{64}$'),
 evidence_url text NOT NULL CHECK (char_length(evidence_url) BETWEEN 12 AND 500 AND evidence_url ~ '^https://[^[:space:]]+$'),
 run_url text NOT NULL CHECK (char_length(run_url) BETWEEN 12 AND 500 AND run_url ~ '^https://[^[:space:]]+$'),
 note text NOT NULL CHECK (char_length(note) BETWEEN 1 AND 1000),
 UNIQUE(contribution_id,reviewer_family,run_url)
);
CREATE OR REPLACE FUNCTION wordbook_store.approve_reviewed(p_id uuid,p_note text) RETURNS jsonb
LANGUAGE plpgsql SET search_path=pg_catalog,wordbook_store AS $$
DECLARE n int; conflict boolean; found_id uuid; selected_hash text; candidate_source text;
BEGIN
 IF p_note IS NULL OR char_length(p_note) NOT BETWEEN 10 AND 1000 THEN RAISE EXCEPTION 'moderation note required'; END IF;
 SELECT source_url INTO candidate_source FROM wordbook_store.contributions WHERE id=p_id AND status='pending' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'pending contribution not found'; END IF;
 SELECT EXISTS(SELECT 1 FROM wordbook_store.reviews r WHERE r.contribution_id=p_id AND r.verdict='CONTRADICTED' AND r.controls_passed) INTO conflict;
 SELECT a.evidence_sha256,count(DISTINCT r.reviewer_family)::int INTO selected_hash,n
 FROM wordbook_store.reviews a
 JOIN wordbook_store.reviews r ON r.contribution_id=a.contribution_id AND r.evidence_sha256=a.evidence_sha256 AND r.evidence_url=a.evidence_url
 WHERE a.contribution_id=p_id AND a.reviewer_kind='source_audit' AND a.verdict='SUPPORTED' AND a.controls_passed
 AND a.evidence_url=candidate_source AND r.reviewer_kind='model' AND r.verdict='SUPPORTED' AND r.controls_passed
 GROUP BY a.evidence_sha256 ORDER BY count(DISTINCT r.reviewer_family) DESC,a.evidence_sha256 LIMIT 1;
 IF coalesce(n,0)<2 OR conflict THEN RAISE EXCEPTION 'review gate not satisfied: % eligible model families, conflict %',coalesce(n,0),conflict; END IF;
 UPDATE wordbook_store.contributions SET status='accepted',review_note=p_note WHERE id=p_id RETURNING id INTO found_id;
 RETURN jsonb_build_object('id',found_id,'status','accepted','eligible_model_families',n,'source_audited',true,'evidence_sha256',selected_hash,'scientific_certification',false);
END $$;
REVOKE ALL ON FUNCTION wordbook_store.approve_reviewed(uuid,text) FROM PUBLIC;
CREATE OR REPLACE FUNCTION wordbook_api.approved_entries()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'wordbook_store'
AS $function$
 SELECT jsonb_build_object('status','accepted','entries',coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb))
 FROM (SELECT c.id,c.submitted_at,c.title,c.summary,c.source_url,c.language,c.contributor,c.review_note,
 (SELECT count(DISTINCT reviewer_family) FROM wordbook_store.reviews r WHERE r.contribution_id=c.id AND r.reviewer_kind='model' AND r.verdict='SUPPORTED' AND r.controls_passed) AS eligible_model_families,
 (SELECT coalesce(bool_or(r.verdict='SUPPORTED' AND r.controls_passed),false) FROM wordbook_store.reviews r WHERE r.contribution_id=c.id AND r.reviewer_kind='source_audit') AS source_audited
 FROM wordbook_store.contributions c WHERE c.status='accepted' ORDER BY c.submitted_at DESC LIMIT 100) s
$function$
;
REVOKE ALL ON FUNCTION wordbook_api.approved_entries() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION wordbook_api.approved_entries() TO wordbook_ingest;
