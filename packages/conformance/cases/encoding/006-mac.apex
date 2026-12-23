Blob data = Blob.valueOf('message');
Blob key = Blob.valueOf('secret');
System.debug(EncodingUtil.convertToHex(Crypto.generateMac('HmacSHA256', data, key)));
System.debug(EncodingUtil.convertToHex(Crypto.generateMac('HmacSHA1', data, key)));
System.debug(EncodingUtil.convertToHex(Crypto.generateMac('HmacMD5', data, key)));
System.debug(EncodingUtil.convertToHex(Crypto.generateMac('hmacsha256', data, key)));
System.debug(EncodingUtil.base64Encode(Crypto.generateMac('HmacSHA512', data, key)));
