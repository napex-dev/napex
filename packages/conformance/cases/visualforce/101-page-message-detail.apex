// ApexPages.Message with a detail: the three-argument constructor and the getters (dlrs asserts on getDetail).
ApexPages.Message two = new ApexPages.Message(ApexPages.Severity.WARNING, 'summary only');
System.debug('two summary ' + two.getSummary());
System.debug('two detail ' + two.getDetail());
System.debug('two severity ' + two.getSeverity());
System.debug('two component ' + two.getComponentLabel());
ApexPages.Message three = new ApexPages.Message(ApexPages.Severity.ERROR, 'the summary', 'the detail');
System.debug('three summary ' + three.getSummary());
System.debug('three detail ' + three.getDetail());
System.debug('three severity ' + three.getSeverity());
ApexPages.addMessage(three);
ApexPages.addMessage(two);
System.debug('count ' + ApexPages.getMessages().size());
System.debug('first detail ' + ApexPages.getMessages()[0].getDetail());
System.debug('second detail ' + ApexPages.getMessages()[1].getDetail());
System.debug('print ' + three);
ApexPages.Message blank = new ApexPages.Message(ApexPages.Severity.INFO, null);
System.debug('null summary ' + blank.getSummary() + ' detail ' + blank.getDetail());
ApexPages.Message blank3 = new ApexPages.Message(ApexPages.Severity.INFO, 's', null);
System.debug('null detail ' + blank3.getDetail());
try {
    ApexPages.Message bad = new ApexPages.Message(null, 's');
    System.debug('null severity ' + bad.getSeverity());
} catch (Exception e) {
    System.debug('null severity: ' + e.getTypeName() + ': ' + e.getMessage());
}
