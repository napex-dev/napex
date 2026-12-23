try {
    Exc_Service.depth(1);
} catch (Exception e) {
    System.debug(e.getStackTraceString());
}
try {
    throw new Exc_AppException('here');
} catch (Exception e) {
    System.debug(e.getStackTraceString());
}
