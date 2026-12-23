// What getChars() gives above 255 and for control characters, and how the bytes are made from it.
List<String> hex = new List<String>();
for (Integer ch : ('Aæ€\t\n' + '\r').getChars()) {
    Integer latin1 = ch < 256 ? ch : 63;
    String digits = '0123456789abcdef';
    hex.add(digits.substring(latin1 >> 4, (latin1 >> 4) + 1) + digits.substring(latin1 & 15, (latin1 & 15) + 1));
}
System.debug(String.join(hex, ''));
System.debug(EncodingUtil.convertToHex(Blob.valueOf('Aæ')));
System.debug(EncodingUtil.convertFromHex(String.join(hex, '')).size());
System.debug('max ' + String.fromCharArray(new List<Integer>{ 65, 98 }));
