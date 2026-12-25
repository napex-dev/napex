// What the number methods say for a null argument.
Integer i; Long l; Decimal d; Double x;
List<String> out = new List<String>();
try { out.add('abs Integer ' + Math.abs(i)); } catch (Exception e) { out.add('abs Integer ' + e.getTypeName() + ': ' + e.getMessage()); }
try { out.add('abs Long ' + Math.abs(l)); } catch (Exception e) { out.add('abs Long ' + e.getTypeName() + ': ' + e.getMessage()); }
try { out.add('abs Decimal ' + Math.abs(d)); } catch (Exception e) { out.add('abs Decimal ' + e.getTypeName() + ': ' + e.getMessage()); }
try { out.add('abs Double ' + Math.abs(x)); } catch (Exception e) { out.add('abs Double ' + e.getTypeName() + ': ' + e.getMessage()); }
try { out.add('setScale ' + Decimal.valueOf('1.25').setScale(i)); } catch (Exception e) { out.add('setScale ' + e.getTypeName() + ': ' + e.getMessage()); }
try { out.add('setScale mode ' + Decimal.valueOf('1.25').setScale(i, System.RoundingMode.HALF_UP)); } catch (Exception e) { out.add('setScale mode ' + e.getTypeName() + ': ' + e.getMessage()); }
for (String line : out) System.debug(line);
