import type { Food, FoodCategory } from './model'

const USDA = 'USDA FoodData Central, SR Legacy (abril de 2018)'
function sourcedFood(id: number, name: string, category: FoodCategory, calories: number, protein: number, carbs: number, fat: number, fiber: number): Food {
  return { id: `usda-${id}`, name, category, nutrientsPerReference: { calories, protein, carbs, fat, fiber }, referenceAmount: 100, unit: 'g', source: `${USDA}; FDC ${id}; valores por 100 g`, sourceUrl: `https://fdc.nal.usda.gov/food-details/${id}/nutrients`, custom: false }
}

/** Values are copied from the USDA SR Legacy release. A user can inspect each source through its FDC ID. */
export const initialFoods: Food[] = [
  sourcedFood(171688,'Manzana con piel, cruda','Frutas',52,.26,13.81,.17,2.4),
  sourcedFood(173944,'Plátano, crudo','Frutas',89,1.09,22.84,.33,2.6),
  sourcedFood(167762,'Fresas, crudas','Frutas',32,.67,7.68,.3,2),
  sourcedFood(169097,'Naranja, cruda','Frutas',47,.94,11.75,.12,2.4),
  sourcedFood(171705,'Aguacate, crudo','Frutas',160,2,8.53,14.66,6.7),
  sourcedFood(174683,'Uvas rojas o verdes, crudas','Frutas',69,.72,18.1,.16,.9),
  sourcedFood(167776,'Pera Bartlett, cruda','Frutas',63,.39,15.01,.16,3.1),
  sourcedFood(171711,'Arándanos, crudos','Frutas',57,.74,14.49,.33,2.4),
  sourcedFood(168153,'Kiwi verde, crudo','Frutas',61,1.14,14.66,.52,3),
  sourcedFood(170379,'Brócoli, crudo','Verduras y hortalizas',34,2.82,6.64,.37,2.6),
  sourcedFood(170393,'Zanahoria, cruda','Verduras y hortalizas',41,.93,9.58,.24,2.8),
  sourcedFood(168462,'Espinaca, cruda','Verduras y hortalizas',23,2.86,3.63,.39,2.2),
  sourcedFood(170457,'Tomate rojo maduro, crudo','Verduras y hortalizas',18,.88,3.89,.2,1.2),
  sourcedFood(168409,'Pepino con piel, crudo','Verduras y hortalizas',15,.65,3.63,.11,.5),
  sourcedFood(170000,'Cebolla, cruda','Verduras y hortalizas',40,1.1,9.34,.1,1.7),
  sourcedFood(168483,'Boniato al horno, sin sal','Verduras y hortalizas',90,2.01,20.71,.15,3.3),
  sourcedFood(170093,'Patata al horno, sin sal','Verduras y hortalizas',93,2.5,21.15,.13,2.2),
  sourcedFood(169249,'Lechuga de hoja verde, cruda','Verduras y hortalizas',15,1.36,2.87,.15,1.3),
  sourcedFood(171477,'Pechuga de pollo asada, solo carne','Carnes',165,31.02,0,3.57,0),
  sourcedFood(171793,'Carne picada de vacuno 90 % magra, cocinada a la plancha','Carnes',204,25.21,0,10.68,0),
  sourcedFood(171998,'Salmón atlántico salvaje, cocinado','Pescados y mariscos',182,25.44,0,8.13,0),
  sourcedFood(171986,'Atún claro en agua, sin sal, escurrido','Pescados y mariscos',116,25.51,0,.82,0),
  sourcedFood(173424,'Huevo entero cocido','Huevos',155,12.58,1.12,10.61,0),
  sourcedFood(170870,'Leche de vaca 2 %','Lácteos',51,3.48,4.97,1.92,0),
  sourcedFood(170894,'Yogur griego natural desnatado','Lácteos',59,10.19,3.6,.39,0),
  sourcedFood(170847,'Queso mozzarella parcialmente desnatado','Lácteos',254,24.26,2.77,15.92,0),
  sourcedFood(173904,'Copos de avena secos','Cereales',379,13.15,67.7,6.52,10.1),
  sourcedFood(169704,'Arroz integral de grano largo, cocido','Cereales',123,2.74,25.58,.97,1.6),
  sourcedFood(168935,'Arroz blanco de grano largo, cocido con sal','Cereales',130,2.69,28.17,.28,.4),
  sourcedFood(168917,'Quinoa cocida','Cereales',120,4.4,21.3,1.92,2.8),
  sourcedFood(169737,'Pasta enriquecida, cocida','Cereales',158,5.8,30.86,.93,1.8),
  sourcedFood(172421,'Lentejas cocidas, sin sal','Legumbres',116,9.02,20.13,.38,7.9),
  sourcedFood(173757,'Garbanzos cocidos, sin sal','Legumbres',164,8.86,27.42,2.59,7.6),
  sourcedFood(173735,'Frijoles negros cocidos, sin sal','Legumbres',132,8.86,23.71,.54,8.7),
  sourcedFood(170567,'Almendras','Frutos secos y semillas',579,21.15,21.55,49.93,12.5),
  sourcedFood(173806,'Cacahuetes tostados en seco, sin sal','Frutos secos y semillas',587,24.35,21.26,49.66,8.4),
  sourcedFood(170187,'Nueces inglesas','Frutos secos y semillas',654,15.23,13.71,65.21,6.7),
  sourcedFood(172688,'Pan integral comercial','Panadería',252,12.45,42.71,3.5,6),
  sourcedFood(171413,'Aceite de oliva','Aceites y grasas',884,0,0,100,0),
  { ...sourcedFood(174158,'Agua embotellada','Bebidas',0,0,0,0,0), referenceAmount: 100, unit: 'ml', source: `${USDA}; FDC 174158; valores por 100 ml` },
]
