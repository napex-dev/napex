Integer depth = 0;
Integer recurse(Integer n) {
    return recurse(n + 1);
}
System.debug('start');
recurse(0);
System.debug('unreachable');
