System.debug(EncodingUtil.convertToHex(Blob.valueOf('Hello åæø')));
System.debug(EncodingUtil.convertToHex(Blob.valueOf('')) == '');
System.debug(EncodingUtil.convertFromHex('48656c6c6f').toString());
System.debug(EncodingUtil.convertFromHex('48656C6C6F').toString());
System.debug(EncodingUtil.convertFromHex('').size());
