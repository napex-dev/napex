try { new Compression.ZipReader(Blob.valueOf('not a zip')); System.debug('text ok'); }
catch (Exception e) { System.debug('text ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Compression.ZipReader r = new Compression.ZipReader(Blob.valueOf('not a zip')); System.debug('text entries ' + r.getEntries().size()); }
catch (Exception e) { System.debug('text entries ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Compression.ZipReader r = new Compression.ZipReader(Blob.valueOf('')); System.debug('empty blob entries ' + r.getEntries().size()); }
catch (Exception e) { System.debug('empty blob ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Compression.ZipReader r = new Compression.ZipReader(null); System.debug('null blob entries ' + r.getEntries().size()); }
catch (Exception e) { System.debug('null blob ' + e.getTypeName() + ': ' + e.getMessage()); }
try { Compression.ZipReader r = new Compression.ZipReader(EncodingUtil.base64Decode('UEsDBAoAAAAAAA==')); System.debug('truncated entries ' + r.getEntries().size()); }
catch (Exception e) { System.debug('truncated ' + e.getTypeName() + ': ' + e.getMessage()); }
