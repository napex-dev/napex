try {
    Database.releaseSavepoint(null);
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
