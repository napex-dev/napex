Exception saved;
try {
    throw new Exc_AppException('kept');
} catch (Exception e) {
    saved = e;
}
System.debug(saved.getMessage());
try {
    throw saved;
} catch (Exc_AppException again) {
    System.debug('again ' + again.getLineNumber());
}
