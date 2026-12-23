List<Integer> xs = new List<Integer>{1};
try {
    xs.get(5);
} catch (ListException e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage() + ' line ' + e.getLineNumber());
}
