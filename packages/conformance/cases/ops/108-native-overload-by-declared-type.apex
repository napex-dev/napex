// Native valueOf overloads through Object variables: Integer, Boolean, Double and String take them as the value's own type; Date and Datetime refuse them (dates/010).
Object text = '12';
Object truth = 'true';
Object num = 5;
Object dec = 2.5;
Object flag = true;
String plainText = '12';
List<String> out = new List<String>();
void add(String label, Object value) { out.add(label + ' ' + value); }
void tried(String label, Boolean throwsOnPurpose) { out.add(label); }
try { add('Integer.valueOf(Object text)', Integer.valueOf(text)); } catch (Exception e) { out.add('Integer.valueOf(Object text) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { add('Integer.valueOf(String)', Integer.valueOf(plainText)); } catch (Exception e) { out.add('Integer.valueOf(String) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { add('Boolean.valueOf(Object text)', Boolean.valueOf(truth)); } catch (Exception e) { out.add('Boolean.valueOf(Object text) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { add('Boolean.valueOf(Object flag)', Boolean.valueOf(flag)); } catch (Exception e) { out.add('Boolean.valueOf(Object flag) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { add('Boolean.valueOf(String)', Boolean.valueOf('true')); } catch (Exception e) { out.add('Boolean.valueOf(String) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { add('Double.valueOf(Object dec)', Double.valueOf(dec)); } catch (Exception e) { out.add('Double.valueOf(Object dec) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { add('Double.valueOf(Object text)', Double.valueOf(text)); } catch (Exception e) { out.add('Double.valueOf(Object text) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { add('String.valueOf(Object num)', String.valueOf(num)); } catch (Exception e) { out.add('String.valueOf(Object num) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { add('String.valueOf(Object dec)', String.valueOf(dec)); } catch (Exception e) { out.add('String.valueOf(Object dec) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { add('Long.valueOf(Object text)', Long.valueOf(String.valueOf(text))); } catch (Exception e) { out.add('Long.valueOf ' + e.getTypeName() + ': ' + e.getMessage()); }
try { add('Id.valueOf(Object)', Id.valueOf((String) text)); } catch (Exception e) { out.add('Id.valueOf ' + e.getTypeName() + ': ' + e.getMessage().replaceAll('[a-zA-Z0-9]{15,18}', '<id>')); }
try { add('Decimal.valueOf(String)', Decimal.valueOf(plainText)); } catch (Exception e) { out.add('Decimal.valueOf(String) ' + e.getTypeName() + ': ' + e.getMessage()); }
try { add('Math.abs(Object num)', Math.abs((Integer) num)); } catch (Exception e) { out.add('Math.abs ' + e.getTypeName() + ': ' + e.getMessage()); }
for (Object o : new List<Object>{ 'true', 'TRUE', 'false', 'abc', '', 5, 0, 2.5, Date.newInstance(2020, 1, 2), null }) {
    try { out.add('Boolean.valueOf(Object [' + o + ']) ' + Boolean.valueOf(o)); } catch (Exception e) { out.add('Boolean.valueOf(Object [' + o + ']) ' + e.getTypeName() + ': ' + e.getMessage()); }
}
for (String s : out) System.debug(s);
