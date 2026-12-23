Exc_AppException root = new Exc_AppException('root');
throw new Exc_ChildException('wrapper', root);
