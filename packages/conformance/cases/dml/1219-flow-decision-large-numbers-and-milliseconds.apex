// How a Decision's Starts With and Ends With write a number from ten million up and a Datetime with milliseconds, both given to Flow.Interview.
// Sb_Op_Typed adds sw_num ew_num, sw_cur ew_cur or sw_time ew_time to vOut; a text that meets both is how the value is written.
static void run(String label, String left, String name, Object value) {
    try {
        Map<String, Object> inputs = new Map<String, Object>{ 'vText' => left, name => value };
        Flow.Interview f = Flow.Interview.createInterview('Sb_Op_Typed', inputs);
        f.start();
        System.debug(label + ' [' + left + '] ' + f.getVariableValue('vOut'));
    } catch (Exception e) { System.debug(label + ' [' + left + '] ' + e.getTypeName() + ' ' + e.getMessage()); }
}
static void number(String label, Object value, List<String> lefts) {
    for (String left : lefts) {
        run('num ' + label, left, 'vNum', value);
        run('cur ' + label, left, 'vCur', value);
    }
}
number('9999999', 9999999, new List<String>{ '9999999', '9999999.0', '9.999999E6' });
number('int 1e7', 10000000, new List<String>{ '10000000', '10000000.0', '1.0E7', '1E+7', '1E7' });
number('long 1e7', 10000000L, new List<String>{ '10000000', '10000000.0', '1.0E7', '1E+7' });
number('decimal 1e7.00', 10000000.00, new List<String>{ '10000000', '10000000.00', '1.0E7', '1E+7' });
number('12345678', 12345678, new List<String>{ '12345678', '12345678.0', '1.2345678E7' });
number('-1e7', -10000000, new List<String>{ '-10000000', '-1.0E7', '-1E+7' });
number('1e9', 1000000000, new List<String>{ '1000000000', '1.0E9', '1E+9' });
number('1e7.5', 10000000.5, new List<String>{ '10000000.5', '10000000.50', '1.00000005E7' });
Datetime base = Datetime.newInstanceGmt(2024, 1, 5, 18, 30, 0);
for (Integer millis : new List<Integer>{ 0, 123, 100, 10, 5 }) {
    for (String tail : new List<String>{ 'Z', '.000Z', '.123Z', '.1Z', '.100Z', '.10Z', '.01Z', '.010Z', '.005Z', '.5Z', '' }) {
        run('ms ' + millis, '2024-01-05T18:30:00' + tail, 'vTime', Datetime.newInstance(base.getTime() + millis));
    }
}
