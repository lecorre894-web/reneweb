import unittest
from compare_bench import summarize
def runs(mode,ms):
    return [{"mode":mode,"patched":mode=="native","versions":{"electron":"45.6.1","chrome":"156.0.8078.129"},"samples":[{"style":"rgb(17, 34, 51)","nodes":10004,"sum":100,"ms":ms,"navMs":100,"rendererKiB":50000} for _ in range(7)]} for _ in range(2)]
class Compare(unittest.TestCase):
    def test_gain(self):
        r=summarize(runs("reference",100),runs("native",90))
        self.assertEqual(r["metrics"]["ms"]["change_percent"],-10)
        self.assertTrue(r["screening_pass"])
    def test_regression(self):
        self.assertFalse(summarize(runs("reference",100),runs("native",111))["screening_pass"])
    def test_wrong_binary_or_dom(self):
        a,b=runs("reference",100),runs("native",90)
        b[0]["patched"]=False
        with self.assertRaises(AssertionError): summarize(a,b)
        b[0]["patched"]=True
        b[0]["samples"][0]["sum"]=1
        with self.assertRaises(AssertionError): summarize(a,b)
if __name__=="__main__": unittest.main()
