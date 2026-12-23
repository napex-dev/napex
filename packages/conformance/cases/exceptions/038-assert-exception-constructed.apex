try {
    throw new System.AssertException('made by hand');
} catch (Exception e) {
    System.debug('caught: ' + e.getMessage());
}
System.debug('after');
