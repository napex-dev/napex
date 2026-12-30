// Which edge characters a flow takes off a text input, printed as the character codes left: by Flow.Interview, for a text and for each text of a collection, and by the flow Invocable.Action, which refuses a collection.
// Sb_Pb_Trim hands its inputs vText and vList back.
static String codes(Object value) {
    if (value == null) return 'null';
    String text = (String) value;
    List<Integer> out = new List<Integer>();
    for (Integer i = 0; i < text.length(); i++) out.add(text.charAt(i));
    return text.length() + ' ' + out;
}
static String every(Object value) {
    if (value == null) return 'null';
    List<String> out = new List<String>();
    for (Object one : (List<Object>) value) out.add(codes(one));
    return out.size() + ': ' + String.join(out, ' | ');
}
List<String> texts = new List<String>{ ' x ', '  a  b  ', '\tx\t', '\nx\n', '\rx\r', '\r\nx\r\n', '\fx\f', '\u00A0x\u00A0', '\u2003x\u2003', '\u3000x\u3000', ' \t\n x y \n\t ', ' \u00A0x\u00A0 ', '   ', '\t\n', '\u00A0', '', 'x', null };
for (Integer i = 0; i < texts.size(); i++) {
    try {
        Flow.Interview f = Flow.Interview.createInterview('Sb_Pb_Trim', new Map<String, Object>{ 'vText' => texts[i], 'vList' => new List<String>{ texts[i], 'k' } });
        f.start();
        System.debug(i + ' given ' + codes(texts[i]) + ' text ' + codes(f.getVariableValue('vText')) + ' list ' + every(f.getVariableValue('vList')));
    } catch (Exception e) { System.debug(i + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
}
for (Integer i = 0; i < texts.size(); i++) {
    Invocable.Action action = Invocable.Action.createCustomAction('flow', 'Sb_Pb_Trim');
    action.setInvocationParameter('vText', texts[i]);
    Invocable.Action.Result result = action.invoke()[0];
    System.debug('action ' + i + ' ' + result.isSuccess() + ' text ' + (result.isSuccess() ? codes(result.getOutputParameters().get('vText')) : String.valueOf(result.getErrors())));
}
for (String text : new List<String>{ ' x ', 'x' }) {
    Invocable.Action action = Invocable.Action.createCustomAction('flow', 'Sb_Pb_Trim');
    action.setInvocationParameter('vList', new List<String>{ text, 'k' });
    Invocable.Action.Result result = action.invoke()[0];
    System.debug('action list [' + text + '] ' + result.isSuccess() + ' ' + result.getOutputParameters() + ' ' + result.getErrors());
}
for (String text : new List<String>{ ' ab ', '\tab\n' }) {
    Invocable.Action action = Invocable.Action.createCustomAction('flow', 'Sb_Op_Text');
    action.setInvocationParameter('vText', text);
    action.setInvocationParameter('vPart', ' ab ');
    Map<String, Object> out = action.invoke()[0].getOutputParameters();
    System.debug('decided ' + codes(text) + ' text ' + codes(out.get('vText')) + ' part ' + codes(out.get('vPart')) + ' ' + out.get('vOut'));
}
