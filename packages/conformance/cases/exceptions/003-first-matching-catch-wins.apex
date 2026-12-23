try {
    throw new Exc_LeafException('x');
} catch (Exc_AppException e) {
    System.debug('app');
} catch (Exc_LeafException e) {
    System.debug('leaf');
} catch (Exception e) {
    System.debug('exception');
}
