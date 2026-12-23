Exc_AppException root = new Exc_AppException('root');
Exc_AppException e = new Exc_AppException('wrapper');
e.initCause(root);
System.debug(e.getCause().getMessage());
System.debug(e);
