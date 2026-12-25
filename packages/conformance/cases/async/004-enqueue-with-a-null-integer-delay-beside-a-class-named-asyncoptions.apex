// The same as 003 with a class named like the other overload's parameter.
public class AsyncOptions {}
Integer delay = null;
try { System.enqueueJob(new Sb_OvlJob(), delay); System.debug('queued'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
