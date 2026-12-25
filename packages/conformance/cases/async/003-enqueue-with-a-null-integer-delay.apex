// enqueueJob with a null Integer delay.
Integer delay = null;
try { System.enqueueJob(new Sb_OvlJob(), delay); System.debug('queued'); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
