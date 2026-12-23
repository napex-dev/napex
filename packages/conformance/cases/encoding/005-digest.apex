Blob d = Blob.valueOf('hello');
System.debug(EncodingUtil.convertToHex(Crypto.generateDigest('SHA-256', d)));
System.debug(EncodingUtil.convertToHex(Crypto.generateDigest('SHA256', d)));
System.debug(EncodingUtil.convertToHex(Crypto.generateDigest('SHA1', d)));
System.debug(EncodingUtil.convertToHex(Crypto.generateDigest('MD5', d)));
System.debug(EncodingUtil.convertToHex(Crypto.generateDigest('SHA-512', d)));
System.debug(Crypto.generateDigest('SHA-256', d).size());
System.debug(EncodingUtil.convertToHex(Crypto.generateDigest('SHA-256', Blob.valueOf(''))));
