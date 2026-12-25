System.debug(ApexPages.currentPage());
System.debug(System.currentPageReference());
try {
    ApexPages.currentPage().getParameters();
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
