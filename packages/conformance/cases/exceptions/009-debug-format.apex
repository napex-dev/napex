Exc_AppException e = new Exc_AppException('formatted');
System.debug(e);
System.debug('' + e);
System.debug(new Exc_AppException());
System.debug(new Exc_Service.ServiceException('inner'));
try {
    Integer x = null;
    x++;
} catch (Exception npe) {
    System.debug(npe);
}
