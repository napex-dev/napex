System.debug('first line');
Exc_CodedException e = new Exc_CodedException('coded', 7);
System.debug(e.getLineNumber());
System.debug(e.getStackTraceString());
