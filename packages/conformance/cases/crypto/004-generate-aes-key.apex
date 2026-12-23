for (Integer size : new List<Integer>{ 128, 192, 256 }) {
  Blob k = Crypto.generateAesKey(size);
  System.debug(size + ' -> ' + k.size() + ' bytes, ' + EncodingUtil.convertToHex(k).length() + ' hex chars');
}
Blob one = Crypto.generateAesKey(256);
Blob two = Crypto.generateAesKey(256);
System.debug(one == two);
System.debug(EncodingUtil.base64Encode(one).length());
for (Integer bad : new List<Integer>{ 0, 1, 64, 127, 129, 255, 257, 512, -128 }) {
  try { System.debug(Crypto.generateAesKey(bad).size()); } catch (Exception e) { System.debug(bad + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
try { Integer n = null; System.debug(Crypto.generateAesKey(n)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
