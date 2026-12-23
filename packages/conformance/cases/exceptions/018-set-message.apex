Exc_AppException e = new Exc_AppException('old');
e.setMessage('new');
System.debug(e.getMessage());
try {
    List<Integer> xs = new List<Integer>();
    xs.get(0);
} catch (ListException le) {
    le.setMessage('changed');
    System.debug(le.getMessage());
}
