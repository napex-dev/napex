System.debug(EncodingUtil.urlEncode('a b', 'UTF-8'));
System.debug(EncodingUtil.urlEncode('åæø', 'UTF-8'));
System.debug(EncodingUtil.urlEncode('a&b=c/d?e#f+g%h', 'UTF-8'));
System.debug(EncodingUtil.urlEncode('A-z_0.9*~!()\'', 'UTF-8'));
System.debug(EncodingUtil.urlEncode('', 'UTF-8') == '');
System.debug(EncodingUtil.urlDecode('a+b%20c', 'UTF-8'));
System.debug(EncodingUtil.urlDecode('%C3%A5%C3%A6%C3%B8', 'UTF-8'));
System.debug(EncodingUtil.urlDecode('a%26b%3Dc', 'UTF-8'));
System.debug(EncodingUtil.urlDecode('%c3%a5', 'utf-8'));
