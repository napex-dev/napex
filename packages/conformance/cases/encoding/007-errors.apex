Blob n = null;
String s = null;
try { EncodingUtil.base64Decode('!!!'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { EncodingUtil.base64Decode(null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { EncodingUtil.base64Encode(null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { EncodingUtil.convertFromHex('zz'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { EncodingUtil.convertFromHex('abc'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { EncodingUtil.convertFromHex(null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { EncodingUtil.convertToHex(null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { EncodingUtil.urlEncode(null, 'UTF-8'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { EncodingUtil.urlDecode(null, 'UTF-8'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { EncodingUtil.urlEncode('a', 'nope'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Blob.valueOf(null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Crypto.generateDigest('SHA-999', Blob.valueOf('a')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Crypto.generateDigest('SHA-256', null); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Crypto.generateDigest(null, Blob.valueOf('a')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Crypto.generateMac('HmacNope', Blob.valueOf('a'), Blob.valueOf('k')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Crypto.generateMac('HmacSHA256', Blob.valueOf('a'), Blob.valueOf('')); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
