SObject s = new Account();
switch on s {
  when SObject x {
    System.debug('same type');
  }
}
