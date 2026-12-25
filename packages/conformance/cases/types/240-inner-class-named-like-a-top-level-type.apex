// An inner class is not the top-level type of the same simple name: instanceof, casts, catch, isAssignableFrom and parameters.
Object nested = new Sb_GadgetHolder.Sb_Gadget();
System.debug(nested instanceof Sb_Gadget);
System.debug(nested instanceof Sb_GadgetHolder.Sb_Gadget);
try {
    Sb_Gadget g = (Sb_Gadget) nested;
    System.debug('cast');
} catch (TypeException e) {
    System.debug(e.getMessage());
}
System.debug(Type.forName('Sb_Gadget').isAssignableFrom(Type.forName('Sb_GadgetHolder.Sb_Gadget')));
Object plain = new Sb_Gadget();
System.debug(plain instanceof Sb_GadgetHolder.Sb_Gadget);
Object dot = new Sb_GadgetHolder.Dot();
System.debug(dot instanceof Sb_Outline);
System.debug(dot instanceof Sb_GadgetHolder.Sb_Outline);
System.debug(new Sb_GadgetHolder().take(new Sb_GadgetHolder.Sb_Gadget()));
try {
    new Sb_GadgetHolder().fail();
} catch (Sb_GadgetException e) {
    System.debug('caught as the top-level one');
} catch (Exception e) {
    System.debug(e.getTypeName());
}
