# El Principito Fitness

Aplicación personal de bienestar construida con React, TypeScript y Vite, con una interfaz inspirada en El Principito.

## Módulos disponibles

- **Mi salud:** perfil, peso, medidas e indicadores orientativos.
- **Nutrición:** diario de comidas, alimentos personalizados e historial. El catálogo base combina USDA FoodData Central SR Legacy y AESAN/BEDCA.
- **Hidratación:** objetivo personal, registros de agua e historial de objetivos.
- **Evolución:** indicadores y gráficas que leen los repositorios de salud, nutrición e hidratación.

Los datos de salud, nutrición e hidratación se guardan en el almacenamiento local del navegador mediante `StorageAdapter` y `Repository`. La aplicación no envía esos registros a servicios externos.

## Desarrollo

```bash
npm install
npm run dev
```

## Compilación

```bash
npm run build
npm run preview
```

## Datos de alimentos

El catálogo incluye datos de USDA FoodData Central y de AESAN/BEDCA. Los registros BEDCA incluyen atribución en la aplicación. Consulta las [condiciones de uso de BEDCA](https://www.bedca.net/bdpub/UsoBD.pdf) antes de redistribuirlos fuera de los usos permitidos por esa base.

## Próximas fases

Entrenamiento aún no está implementado.
