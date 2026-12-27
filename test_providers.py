import unittest,tempfile
from pathlib import Path
from unittest.mock import patch
import providers
class ProviderTests(unittest.TestCase):
 def test_dpapi_roundtrip(self):
  self.assertEqual(providers.dpapi(providers.dpapi(b"test-only"),True),b"test-only")
 def test_official_adapters_without_external_calls(self):
  with tempfile.TemporaryDirectory(dir=providers.ROOT) as tmp:
   with patch.object(providers,"CONFIG",Path(tmp)/"test.dpapi"),patch.object(providers,"USAGE",Path(tmp)/"usage.json"):
    with self.assertRaises(ValueError):providers.translate("deepl","Hello","zh")
    with self.assertRaises(ValueError):providers.configure({"provider":"deepl","key":"fake"})
    for p in providers.PROVIDERS:providers.configure({"provider":p,"key":"fake","appid":"1234","consent":True})
    self.assertNotIn(b"fake",providers.CONFIG.read_bytes())
    cases={"deepl":{"translations":[{"text":"测试","detected_source_language":"EN"}]},"google":{"data":{"translations":[{"translatedText":"测试","detectedSourceLanguage":"en"}]}},"baidu":{"from":"en","trans_result":[{"dst":"测试"}]},"doubao":{"code":20000000,"data":{"translation_list":[{"translation":"测试","source_language":"en"}]}}}
    for p,response in cases.items():
     with patch.object(providers,"request_json",return_value=response) as call:
      out=providers.translate(p,"Hello","zh")
      self.assertEqual(out["translation"],"测试")
      self.assertEqual(out["languages"],["en"])
      self.assertTrue(call.call_args.args[0].startswith("https://"))
      self.assertEqual(providers.status()[p]["used"],5)
    providers.configure({"provider":"deepl","remove":True})
    self.assertFalse(providers.status()["deepl"]["configured"])
    with self.assertRaises(ValueError): providers.translate("deepl","Hello","zh")
if __name__=="__main__":unittest.main()
