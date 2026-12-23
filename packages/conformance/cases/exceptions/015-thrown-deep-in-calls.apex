try {
    Exc_Service.depth(3);
} catch (Exc_Service.ServiceException e) {
    System.debug(e.getMessage() + ' line ' + e.getLineNumber());
    System.debug(e.getTypeName());
}
