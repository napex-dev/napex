// A Decision's Starts With and Ends With of a text against a number, a currency, a Boolean, a date and a datetime, and against the literals true and 1.
// Sb_Op_Typed adds one tag to vOut for each condition that is met, so the texts tried say how the org writes each value.
static void run(String label, String text, Map<String, Object> inputs) {
    inputs.put('vText', text);
    try {
        Flow.Interview f = Flow.Interview.createInterview('Sb_Op_Typed', inputs);
        f.start();
        System.debug(label + ' [' + text + '] ' + f.getVariableValue('vOut'));
    } catch (Exception e) { System.debug(label + ' [' + text + '] ' + e.getTypeName() + ' ' + e.getMessage()); }
}
for (String text : new List<String>{ '', 'x', 'true', '1' }) run('nothing', text, new Map<String, Object>());
run('null text', null, new Map<String, Object>{ 'vNum' => 5, 'vBool' => true });
for (String text : new List<String>{ '5', '5.0', '5.00', '15', '51', 'x5.00' }) run('num 5', text, new Map<String, Object>{ 'vNum' => 5, 'vCur' => 5 });
for (String text : new List<String>{ '1.5', '1.50', '1,5' }) run('num 1.5', text, new Map<String, Object>{ 'vNum' => 1.5, 'vCur' => 1.5 });
for (String text : new List<String>{ '1000', '1,000', '1000.00', '1,000.00', '$1,000.00' }) run('num 1000', text, new Map<String, Object>{ 'vNum' => 1000, 'vCur' => 1000 });
for (String text : new List<String>{ '5', '5.00', '05' }) run('num 5.00', text, new Map<String, Object>{ 'vNum' => 5.00, 'vCur' => 5.00 });
for (String text : new List<String>{ '-0.5', '-.5', '0.5' }) run('num -0.5', text, new Map<String, Object>{ 'vNum' => -0.5, 'vCur' => -0.5 });
for (String text : new List<String>{ 'true', 'TRUE', 'True', 'false', '1' }) run('bool true', text, new Map<String, Object>{ 'vBool' => true });
for (String text : new List<String>{ 'false', 'FALSE', 'true', '0' }) run('bool false', text, new Map<String, Object>{ 'vBool' => false });
for (String text : new List<String>{ '2024-01-05', '1/5/2024', '01/05/2024', 'Fri Jan 05', '2024', '05', '2024-01-05 00:00:00' }) run('date', text, new Map<String, Object>{ 'vDate' => Date.newInstance(2024, 1, 5) });
for (String text : new List<String>{ '2024-01-05 18:30:00', '2024-01-05T18:30:00Z', '2024-01-05T18:30:00.000Z', '2024-01-05T10:30:00', '1/5/2024', '1/5/2024, 10:30 AM', '1/5/2024 10:30 AM', '2024-01-05', 'Z', '00' }) run('datetime', text, new Map<String, Object>{ 'vTime' => Datetime.newInstanceGmt(2024, 1, 5, 18, 30, 0) });
