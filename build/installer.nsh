!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Bienvenue dans René Web 8.5.1"
  !define MUI_WELCOMEPAGE_TEXT "Navigateur gratuit, sans Google ni compte.$\r$\n$\r$\nNouveautés de cette version :$\r$\nRené Web 8.5.1$\r$\n- Politique de confidentialité affichée pendant l'installation : aucune donnée personnelle collectée, aucune télémétrie.$\r$\n- Le Mode zone sensible coupe aussi la mise à jour automatique du WordBook.$\r$\n- Préparation de la signature numérique de l'installateur (SignPath Foundation) pour supprimer l'avertissement Windows.$\r$\n$\r$\n---$\r$\n[Code signing policy](https://github.com/lecorre894-web/reneweb/blob/main/CODE_SIGNING_POLICY.md) · [Confidentialité](https://github.com/lecorre894-web/reneweb/blob/main/PRIVACY.md)$\r$\n$\r$\nSi René Web est déjà installé, il est mis à jour sur place : vos réglages sont conservés."
  !insertmacro MUI_PAGE_WELCOME
!macroend
