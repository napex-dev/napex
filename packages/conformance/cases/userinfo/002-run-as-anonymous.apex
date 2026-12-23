User u = new User();
System.runAs(u) {
    System.debug('in');
}
System.debug('after');
