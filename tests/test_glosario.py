from glosario import buscar_glosario 

def test_busqueda_admite_mayusculas_tildes_y_espacios(): 
    resultados = buscar_glosario("  INFLACIÓN   MENSUAL  ") 
    claves = [concepto["clave"] for concepto in resultados] 

    assert "inflacion_mensual" in claves 


def test_busqueda_sin_coincidencias_devuelve_lista_vacia():
    resultados = buscar_glosario("concepto_inexistente_93536")

    assert resultados == []