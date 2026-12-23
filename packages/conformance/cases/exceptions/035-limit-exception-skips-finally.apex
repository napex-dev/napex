Integer recurse(Integer n) {
    return recurse(n + 1);
}
try {
    recurse(0);
} finally {
    System.debug('cleanup');
}
