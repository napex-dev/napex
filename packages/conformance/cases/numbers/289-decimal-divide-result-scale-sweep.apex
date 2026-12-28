// The scale of a / b over the scales of a and b: exact quotients, rounded ones with trailing zeros, and the Integer, Long and compound forms.
void show(String label, Decimal q) {
    System.debug(label + ' => ' + q + ' | scale ' + q.scale() + ' precision ' + q.precision());
}
for (String a : new List<String>{ '600', '600.0', '600.00', '6E2', '0', '0.00' }) {
    for (String b : new List<String>{ '2', '0.2', '0.20', '0.000002', '2.000000', '2E2' }) {
        show(a + ' / ' + b, Decimal.valueOf(a) / Decimal.valueOf(b));
    }
}
Decimal amount = 250.00;
Decimal source = 0.500000;
Decimal target = 1.250000;
show('converted', amount / source);
show('converted times rate', (amount / source) * target);
Integer i = 100;
Long l = 100;
show('integer / decimal', i / 0.50);
show('long / decimal', l / 0.50);
show('integer / negative scale', i / Decimal.valueOf('2E2'));
Decimal compound = 500;
compound /= 0.05;
show('compound', compound);
for (List<String> pair : new List<List<String>>{
    new List<String>{ '1E40', '3' },
    new List<String>{ '1000000000000000000000000000000000001', '1' },
    new List<String>{ '10000000000000000000000000000000000000001', '1.00' },
    new List<String>{ '123000000000000000000000000000000000000', '1' },
    new List<String>{ '1', '1.0000000000000000000000000000000000001' },
    new List<String>{ '9999999999999999999999999999999999999', '1' },
    new List<String>{ '0.9999999999999999999999999999999999999', '1' },
    new List<String>{ '2.00000000000000000000000000000000000001', '2' },
    new List<String>{ '30000000000000000000000000000000000003', '3E1' }
}) {
    show(pair[0] + ' / ' + pair[1], Decimal.valueOf(pair[0]) / Decimal.valueOf(pair[1]));
}
