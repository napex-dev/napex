Integer recurse(Integer n) {
    if (n > 995) {
        System.debug(n);
    }
    return recurse(n + 1);
}
recurse(1);
