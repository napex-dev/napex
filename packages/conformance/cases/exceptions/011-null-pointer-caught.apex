try {
    String s = null;
    s.toLowerCase();
} catch (NullPointerException e) {
    System.debug(e.getTypeName());
    System.debug(e.getMessage());
    System.debug(e.getLineNumber());
}
