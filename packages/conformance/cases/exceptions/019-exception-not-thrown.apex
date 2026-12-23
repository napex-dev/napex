Exception e = new Exc_AppException('never thrown');
System.debug(e.getMessage());
System.debug(e.getLineNumber());
System.debug(e.getTypeName());
