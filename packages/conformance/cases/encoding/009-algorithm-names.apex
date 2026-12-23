Blob d = Blob.valueOf('hello');
for (String a : new List<String>{ 'SHA-1', 'SHA-384', 'SHA384', 'SHA512', 'sha-256', 'md5', 'SHA3-256', 'SHA-224' }) {
  try { System.debug(a + ' ' + Crypto.generateDigest(a, d).size()); } catch (Exception e) { System.debug(a + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
for (String a : new List<String>{ 'HmacSHA384', 'HMACSHA256', 'hmacsha1', 'HmacSHA224', 'HmacSHA3-256', 'SHA256' }) {
  try { System.debug(a + ' ' + Crypto.generateMac(a, d, d).size()); } catch (Exception e) { System.debug(a + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
try { Blob.valueOf('x').toString(); System.debug(EncodingUtil.base64Decode('/w==').size()); System.debug(EncodingUtil.base64Decode('/w==').toString()); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug(EncodingUtil.base64Decode('YW Jj').toString());
System.debug(EncodingUtil.base64Decode('YW\nJj').toString());
System.debug(EncodingUtil.base64Decode('YWJj==').toString());
System.debug(EncodingUtil.convertToHex(EncodingUtil.base64Decode('/w==')));
System.debug(EncodingUtil.convertFromHex('00ff').size());
try { System.debug(EncodingUtil.convertFromHex('zzz')); } catch (Exception e) { System.debug(e.getMessage()); }
try { System.debug(EncodingUtil.urlDecode('%zz', 'UTF-8')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(EncodingUtil.urlDecode('a', 'nope')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
System.debug(EncodingUtil.urlEncode('a b', 'ISO-8859-1') + EncodingUtil.urlEncode('å', 'ISO-8859-1'));
System.debug(EncodingUtil.urlEncode('a b', 'utf-8'));
