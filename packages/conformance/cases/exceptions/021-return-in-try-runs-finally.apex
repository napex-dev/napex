System.debug(Exc_Service.guarded(false));
try {
    Exc_Service.guarded(true);
} catch (Exception e) {
    System.debug('caught ' + e.getMessage());
}
