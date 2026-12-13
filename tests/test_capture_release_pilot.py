import importlib.util, tempfile, unittest, zipfile
from pathlib import Path
spec=importlib.util.spec_from_file_location('pack',Path(__file__).resolve().parents[1]/'tools'/'build_capture_release_pilot.py')
pack=importlib.util.module_from_spec(spec);spec.loader.exec_module(pack)
class PackTests(unittest.TestCase):
    def test_deterministic_and_verified(self):
        with tempfile.TemporaryDirectory() as t:
            r=Path(t);s=r/'source';s.mkdir();(s/'a.png').write_bytes(b'abc');(s/'secret.zip').write_bytes(b'not exported')
            a=pack.build(s,r/'a','a'*40);b=pack.build(s,r/'b','a'*40)
            self.assertEqual(a,b);self.assertEqual(len(a['files']),1);self.assertEqual(pack.verify(r/'a'),a)
            (r/'a'/a['archive']).write_bytes(b'bad')
            with self.assertRaises(ValueError): pack.verify(r/'a')
if __name__=='__main__': unittest.main()
