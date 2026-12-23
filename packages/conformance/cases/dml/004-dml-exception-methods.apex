Account b = new Account();
try {
    insert b;
} catch (DmlException e) {
    System.debug(e.getMessage());
    System.debug(e.getNumDml());
    System.debug(e.getDmlType(0));
    System.debug(e.getDmlFieldNames(0));
    System.debug(e.getDmlIndex(0));
    System.debug(e.getDmlMessage(0));
    System.debug(e.getDmlId(0));
    System.debug(e.getTypeName());
}
