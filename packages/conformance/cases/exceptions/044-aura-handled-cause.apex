AuraHandledException e = new AuraHandledException('top');
e.initCause(new IllegalArgumentException('inner'));
System.debug(e.getCause().getMessage());
System.debug(e.getMessage());
