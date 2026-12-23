String e = EncodingUtil.base64Encode(Blob.valueOf('Hello åæø'));
System.debug(e);
System.debug(EncodingUtil.base64Decode(e).toString());
System.debug(EncodingUtil.base64Encode(Blob.valueOf('')) == '');
System.debug(EncodingUtil.base64Encode(Blob.valueOf('a')));
System.debug(EncodingUtil.base64Encode(Blob.valueOf('ab')));
System.debug(EncodingUtil.base64Decode('YQ==').size());
System.debug(EncodingUtil.base64Decode('YQ').toString());
System.debug(EncodingUtil.base64Decode('').size());
