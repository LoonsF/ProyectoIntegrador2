.PHONY: help start start-dev stop build logs clean seed test

# Variables
DOCKER_COMPOSE = docker-compose
DOCKER_COMPOSE_DEV = docker-compose -f docker-compose.dev.yml

# Ayuda
help:
	@echo "Comandos disponibles:"
	@echo "  make start      - Inicia el sistema en producción"
	@echo "  make start-dev  - Inicia el sistema en desarrollo"
	@echo "  make stop       - Detiene todos los servicios"
	@echo "  make build      - Construye las imágenes Docker"
	@echo "  make logs       - Muestra los logs de todos los servicios"
	@echo "  make clean      - Limpia contenedores, imágenes y volúmenes"
	@echo "  make seed       - Ejecuta la semilla de datos iniciales"
	@echo "  make test       - Ejecuta las pruebas"
	@echo "  make backup     - Realiza backup de la base de datos"
	@echo "  make restore    - Restaura backup de la base de datos"

# Producción
start:
	$(DOCKER_COMPOSE) up -d

start-dev:
	$(DOCKER_COMPOSE_DEV) up -d

stop:
	$(DOCKER_COMPOSE) down
	$(DOCKER_COMPOSE_DEV) down

build:
	$(DOCKER_COMPOSE) build --no-cache

logs:
	$(DOCKER_COMPOSE) logs -f

logs-dev:
	$(DOCKER_COMPOSE_DEV) logs -f

# Desarrollo
dev-backend:
	cd backend && npm run dev

dev-frontend:
	cd frontend && npm run dev

# Base de datos
seed:
	docker exec hotel-backend-dev npm run seed

backup:
	./mongodb/scripts/backup.sh

restore:
	@echo "Restaurando backup..."
	@read -p "Nombre del archivo backup: " filename; \
	docker exec -t hotel-mongodb mongorestore --archive=/backups/$$filename

# Limpieza
clean:
	$(DOCKER_COMPOSE) down -v --rmi all --remove-orphans
	$(DOCKER_COMPOSE_DEV) down -v --rmi all --remove-orphans
	docker system prune -af
	docker volume prune -f

clean-dev:
	$(DOCKER_COMPOSE_DEV) down -v --rmi all --remove-orphans

# Pruebas
test:
	docker exec hotel-backend-dev npm test

test-watch:
	docker exec hotel-backend-dev npm run test:watch

# Monitoreo
status:
	$(DOCKER_COMPOSE) ps

status-dev:
	$(DOCKER_COMPOSE_DEV) ps

# Shell
shell-backend:
	docker exec -it hotel-backend-dev sh

shell-mongo:
	docker exec -it hotel-mongodb mongosh -u $$MONGO_ROOT_USER -p $$MONGO_ROOT_PASSWORD

# Deploy
deploy-staging:
	@echo "Desplegando en staging..."
	git push staging main

deploy-production:
	@echo "Desplegando en producción..."
	git push production main

# Health check
health:
	curl http://localhost:5000/health || echo "Backend no responde"
	curl http://localhost:3000 || echo "Frontend no responde"
	curl http://localhost:8081 || echo "Mongo Express no responde"