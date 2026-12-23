try {
    String s = null;
    s.toLowerCase();
} catch (Exception e) {
    System.debug(e.getLineNumber());
    throw e;
}
