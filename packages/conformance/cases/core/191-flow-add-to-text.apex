// A flow's Add on a text variable: with something to add, and with nothing.
String text(Map<String, Object> inputs) {
    try {
        Flow.Interview f = Flow.Interview.createInterview('Sb_Add_Text', inputs);
        f.start();
        return 'plain=' + f.getVariableValue('vPlain');
    } catch (Exception e) {
        return e.getTypeName() + ' ' + e.getMessage();
    }
}
System.debug('1 text ' + text(new Map<String, Object>{ 'vMore' => 'a' }));
System.debug('2 nothing to add ' + text(new Map<String, Object>()));
System.debug('3 null to add ' + text(new Map<String, Object>{ 'vMore' => null }));
