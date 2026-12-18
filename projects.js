// The slug also points to the original live demo and both local covers.
export const projects = [
  {
    slug:'kosmetolog-primer', name:'Наталья Белоцерковская', field:'Косметология', world:'pearl',
    copy:'Сайт косметолога. Можно сравнить процедуры по времени и цене, собрать свой список и отправить его специалисту.'
  },
  {
    slug:'kunak-primer', name:'Кунак', field:'Рестораны', world:'ember',
    copy:'Сайт дагестанского кафе. От горячего чуду на первом экране до меню, часов работы и звонка в кафе.'
  },
  {
    slug:'mebel-na-zakaz', name:'Мебель на заказ', field:'Мебель', world:'sand',
    copy:'Кухни и гардеробные по индивидуальным размерам. В конфигураторе можно подобрать отделку и оценить стоимость.'
  },
  {
    slug:'dentis-kazan', name:'Дентис', field:'Стоматология', world:'ice',
    copy:'Сайт частной клиники в Казани. Пациент выбирает процедуры и сразу видит примерную стоимость лечения.'
  },
  {
    slug:'svoi-rostov', name:'Свои', field:'Салоны красоты', world:'sea',
    copy:'Сайт ростовской студии красоты. Посетитель собирает услуги в один список и отправляет его администратору.'
  },
  {
    slug:'kabinet-kosmetologa-moskva', name:'Кабинет косметолога', field:'Косметология', world:'iris',
    copy:'Сайт московского кабинета с портретной съёмкой, описанием подхода и калькулятором стоимости процедур.'
  },
  {
    slug:'yams-new', name:'Студия ЯМС', field:'Косметология', world:'rose',
    copy:'Студия косметологии в Петербурге. Подробный гид по видам ухода, аппаратным методикам и ценам.'
  }
]
export const siteURL = project=>'https://dreme6565-gif.github.io/Demo/'+project.slug+'/'
export const contact = {
  href:'https://github.com/dreme6565-gif/orbit-portfolio/issues/new?title='+encodeURIComponent('Обсудить сайт'),
  text:'Написать на GitHub',
  note:'Сообщение будет публичным. Не указывайте личные данные.'
}
