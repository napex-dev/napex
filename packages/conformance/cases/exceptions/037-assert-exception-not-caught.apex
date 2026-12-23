try {
    System.assert(false, 'caught?');
} catch (System.AssertException e) {
    System.debug('caught as AssertException');
} catch (Exception e) {
    System.debug('caught as Exception');
} finally {
    System.debug('finally');
}
System.debug('after');
