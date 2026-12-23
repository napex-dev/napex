try {
    throw new Exc_CodedException('coded', 42);
} catch (Exc_CodedException e) {
    System.debug(e.getMessage() + ' ' + e.getCode() + ' ' + e.code);
    System.debug(e);
}
