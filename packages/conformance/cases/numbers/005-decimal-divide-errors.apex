Decimal ten = 10;
Decimal nothing = null;
try { System.debug(ten.divide(0, 2, RoundingMode.HALF_UP)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(ten.divide(Decimal.valueOf('0.00'), 2, RoundingMode.HALF_UP)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(ten.divide(nothing, 2, RoundingMode.HALF_UP)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(ten.divide(3, 2, null)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(nothing.divide(3, 2, RoundingMode.HALF_UP)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Integer s = null; System.debug(ten.divide(3, s, RoundingMode.HALF_UP)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { System.debug(ten.divide(3, 2, RoundingMode.UNNECESSARY)); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
