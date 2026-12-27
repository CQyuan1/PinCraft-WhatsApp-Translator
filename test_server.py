"""Tests use invented text and reserved fictional telephone numbers."""
import unittest
import server

class TranslationTests(unittest.TestCase):
    def test_phone(self):
        self.assertEqual(server.phone_context("+12025550100")["region"], "US")
        self.assertIsNone(server.phone_hint("Example Shop"))
    def test_detection(self):
        self.assertEqual(server.detect("Could you send your product catalog and shipping cost?"),"en")
        self.assertEqual(server.detect("Bonjour, je voudrais un devis pour des badges personnalisés."),"fr")
        self.assertEqual(server.detect("您好，请问可以定制徽章吗？"),"zh")
    def test_chinese_english(self):
        if not {"zh_en","en_zh"}.issubset(server.available_pairs()):
            self.skipTest("Install the English/Chinese models first.")
        for text,src,dst in [("Please send a price quotation for 100 pieces.","en","zh"),("您好，请问可以报价吗？","zh","en")]:
            self.assertNotEqual(server.translate(text,dst,src)["translation"],text)

if __name__=="__main__":unittest.main()
